"""Merge the Results slides into the team deck and touch up its case-study maps.

  python3 presentation/integrate_into_deck.py

Reads
  presentation/original/Survivable Network Design at TTU.pptx   (the team deck, as downloaded)
  presentation/build/deck-results-slides.pptx                   (node build_results_slides.js --deck)
  presentation/data/ttu_full.json, ttu_quad7.json               (the solver output the maps were drawn from)
Writes
  presentation/Survivable Network Design at TTU.pptx

What it changes, and nothing else:
  1. The team deck's one "Results" slide (both charts side by side) is replaced by two slides,
     Results · Speed and Results · Cost, built in the deck's own dark theme and CONTENT layout.
  2. On the two case-study slides, the cables greedy added to patch its tree are drawn dashed
     (matched to the solver output by position, and checked), and the greedy captions say so.
The zip is written with files only and [Content_Types].xml first (SharePoint/OneDrive refuse
archives with folder entries).
"""
import json
import os
import re
import sys
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
DECK_IN = os.path.join(HERE, 'original', 'Survivable Network Design at TTU.pptx')
SLIDES_IN = os.path.join(HERE, 'build', 'deck-results-slides.pptx')
OUT = os.path.join(HERE, 'Survivable Network Design at TTU.pptx')

R_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
CT = {
    'slide': 'application/vnd.openxmlformats-officedocument.presentationml.slide+xml',
    'chart': 'application/vnd.openxmlformats-officedocument.drawingml.chart+xml',
    'notes': 'application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml',
}


def read_zip(path):
    with zipfile.ZipFile(path) as z:
        return {n: z.read(n) for n in z.namelist() if not n.endswith('/')}


def txt(parts, name):
    return parts[name].decode('utf-8')


def rels_of(part):
    d, f = os.path.split(part)
    return f'{d}/_rels/{f}.rels'


def parse_rels(xml):
    return {m.group(1): (m.group(2), m.group(3)) for m in re.finditer(
        r'<Relationship Id="([^"]+)" Type="([^"]+)" Target="([^"]+)"\s*/>', xml)}


def resolve(base_part, target):
    if target.startswith('/'):
        return target[1:]
    return os.path.normpath(os.path.join(os.path.dirname(base_part), target)).replace(os.sep, '/')


def next_name(parts, pattern):
    """First free number for e.g. 'ppt/charts/chart{}.xml'."""
    k = 1
    while pattern.format(k) in parts:
        k += 1
    return pattern.format(k)


def rels_xml(rels):
    body = ''.join(f'<Relationship Id="{i}" Type="{t}" Target="{g}"/>' for i, (t, g) in rels.items())
    return ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
            f'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">{body}</Relationships>')


class Deck:
    def __init__(self, parts):
        self.p = parts

    def s(self, name):
        return txt(self.p, name)

    def put(self, name, text):
        self.p[name] = text.encode('utf-8')

    def add_override(self, part, ctype):
        ct = self.s('[Content_Types].xml')
        if f'PartName="/{part}"' not in ct:
            ct = ct.replace('</Types>', f'<Override PartName="/{part}" ContentType="{ctype}"/></Types>')
            self.put('[Content_Types].xml', ct)

    def drop(self, part):
        for n in (part, rels_of(part)):
            self.p.pop(n, None)
        ct = re.sub(rf'<Override PartName="/{re.escape(part)}"[^>]*/>', '', self.s('[Content_Types].xml'))
        self.put('[Content_Types].xml', ct)

    # slides in show order
    def slide_order(self):
        rels = parse_rels(self.s('ppt/_rels/presentation.xml.rels'))
        ids = re.findall(r'<p:sldId id="(\d+)" r:id="([^"]+)"/>', self.s('ppt/presentation.xml'))
        return [(sid, rid, resolve('ppt/presentation.xml', rels[rid][1])) for sid, rid in ids]

    def layout_named(self, name):
        for n in sorted(self.p):
            if re.fullmatch(r'ppt/slideLayouts/slideLayout\d+\.xml', n) and f'<p:cSld name="{name}"' in self.s(n):
                return n
        raise SystemExit(f'team deck has no "{name}" layout')

    def remove_slide(self, slide_part):
        """Remove a slide with its notes and charts (and the charts' embedded workbooks)."""
        rels = parse_rels(self.s(rels_of(slide_part)))
        for t, g in rels.values():
            tgt = resolve(slide_part, g)
            if t.endswith('/chart'):
                for t2, g2 in parse_rels(self.s(rels_of(tgt))).values() if rels_of(tgt) in self.p else []:
                    self.p.pop(resolve(tgt, g2), None)
                self.drop(tgt)
            elif t.endswith('/notesSlide'):
                self.drop(tgt)
        self.drop(slide_part)
        prels = parse_rels(self.s('ppt/_rels/presentation.xml.rels'))
        rid = next(i for i, (t, g) in prels.items() if resolve('ppt/presentation.xml', g) == slide_part)
        del prels[rid]
        self.put('ppt/_rels/presentation.xml.rels', rels_xml(prels))
        self.put('ppt/presentation.xml', re.sub(rf'<p:sldId id="\d+" r:id="{rid}"/>', '', self.s('ppt/presentation.xml')))

    def insert_slide(self, src, src_slide, before_sid, layout_part):
        """Copy one slide (with its charts, workbooks and notes) from another package."""
        slide = next_name(self.p, 'ppt/slides/slide{}.xml')
        rels = parse_rels(txt(src, rels_of(src_slide)))
        new_rels = {}
        for rid, (t, g) in rels.items():
            tgt = resolve(src_slide, g)
            if t.endswith('/slideLayout'):
                new_rels[rid] = (t, '../slideLayouts/' + os.path.basename(layout_part))
            elif t.endswith('/chart'):
                chart = next_name(self.p, 'ppt/charts/chart{}.xml')
                self.p[chart] = src[tgt]
                crels = parse_rels(txt(src, rels_of(tgt)))
                for crid, (ct, cg) in list(crels.items()):
                    emb_src = resolve(tgt, cg)
                    emb = next_name(self.p, 'ppt/embeddings/Microsoft_Excel_Worksheet_results{}.xlsx')
                    self.p[emb] = src[emb_src]
                    crels[crid] = (ct, '../embeddings/' + os.path.basename(emb))
                self.put(rels_of(chart), rels_xml(crels))
                self.add_override(chart, CT['chart'])
                new_rels[rid] = (t, '../charts/' + os.path.basename(chart))
            elif t.endswith('/notesSlide'):
                notes = next_name(self.p, 'ppt/notesSlides/notesSlide{}.xml')
                self.p[notes] = src[tgt]
                master = next(n for n in self.p if re.fullmatch(r'ppt/notesMasters/notesMaster\d+\.xml', n))
                self.put(rels_of(notes), rels_xml({
                    'rId1': ('http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesMaster', '../notesMasters/' + os.path.basename(master)),
                    'rId2': ('http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide', '../slides/' + os.path.basename(slide)),
                }))
                self.add_override(notes, CT['notes'])
                new_rels[rid] = (t, '../notesSlides/' + os.path.basename(notes))
            else:
                raise SystemExit(f'unexpected relationship on {src_slide}: {t}')
        self.p[slide] = src[src_slide]
        self.put(rels_of(slide), rels_xml(new_rels))
        self.add_override(slide, CT['slide'])

        prels = parse_rels(self.s('ppt/_rels/presentation.xml.rels'))
        k = 1
        while f'rId{k}' in prels:
            k += 1
        prels[f'rId{k}'] = (R_NS + '/slide', 'slides/' + os.path.basename(slide))
        self.put('ppt/_rels/presentation.xml.rels', rels_xml(prels))
        pres = self.s('ppt/presentation.xml')
        sid = max(int(i) for i in re.findall(r'<p:sldId id="(\d+)"', pres)) + 1
        anchor = f'<p:sldId id="{before_sid}" '
        assert anchor in pres
        pres = pres.replace(anchor, f'<p:sldId id="{sid}" r:id="rId{k}"/>' + anchor, 1)
        self.put('ppt/presentation.xml', pres)
        return slide

    def write(self, path):
        names = sorted(self.p, key=lambda n: (n != '[Content_Types].xml', n))
        tmp = path + '.tmp'
        with zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as z:
            for n in names:
                z.writestr(n, self.p[n])
        os.replace(tmp, path)


def slide_with_text(deck, needle):
    hits = [(sid, part) for sid, _, part in deck.slide_order() if needle in deck.s(part)]
    if len(hits) != 1:
        raise SystemExit(f'expected one slide containing {needle!r}, found {len(hits)}')
    return hits[0]


def line_ends(sp):
    m = re.search(r'<a:xfrm((?: flip[HV]="1")*)><a:off x="(\d+)" y="(\d+)"/><a:ext cx="(\d+)" cy="(\d+)"/>', sp)
    flips, x, y, w, h = m.group(1), *map(int, m.groups()[1:])
    if ('flipH' in flips) != ('flipV' in flips):
        return (x, y + h), (x + w, y)
    return (x, y), (x + w, y + h)


def dash_added_cables(deck, part, run, label):
    """Dash greedy's 'added' cables. The slide draws them in solver order; check that by geometry."""
    xml = deck.s(part)
    pat = re.compile(r'<p:sp><p:nvSpPr><p:cNvPr id="\d+" name="(?:b1\|)?%s cable #\d+"/>.*?</p:sp>' % label, re.S)
    sps = list(pat.finditer(xml))
    chosen, phase, nodes = run['chosen'], run['phase'], run['nodes']
    if len(sps) != len(chosen):
        raise SystemExit(f'{part}: {len(sps)} {label} cables on the slide, {len(chosen)} in the solver output')
    # slide position = a * map position + b per axis; fit it, then check every cable lands on its pair
    pts = [line_ends(m.group(0)) for m in sps]
    # least squares on midpoints (independent of which end is which)
    mx = [(nodes[i]['x'] + nodes[j]['x']) / 2 for i, j in chosen]
    my = [(nodes[i]['y'] + nodes[j]['y']) / 2 for i, j in chosen]
    sx = [(a[0] + b[0]) / 2 for a, b in pts]
    sy = [(a[1] + b[1]) / 2 for a, b in pts]

    def lsq(u, v):
        n = len(u); su, sv = sum(u), sum(v)
        suu = sum(a * a for a in u); suv = sum(a * b for a, b in zip(u, v))
        a = (n * suv - su * sv) / (n * suu - su * su)
        return a, (sv - a * su) / n
    (ax, bx), (ay, by) = lsq(mx, sx), lsq(my, sy)
    worst = max(max(abs(ax * u + bx - v) for u, v in zip(mx, sx)), max(abs(ay * u + by - v) for u, v in zip(my, sy)))
    if worst > 1000:  # EMU; 1000 EMU is about 0.001 inch
        raise SystemExit(f'{part}: {label} cables are not in solver order (off by {worst:.0f} EMU)')
    out, last = [], 0
    for m, ph in zip(sps, phase):
        sp = m.group(0)
        if ph == 'added':
            sp = sp.replace('<a:prstDash val="solid"/>', '<a:prstDash val="dash"/>')
            assert 'val="dash"' in sp
        out.append(xml[last:m.start()] + sp)
        last = m.end()
    deck.put(part, ''.join(out) + xml[last:])
    return phase.count('added')


def set_runs(deck, part, shape_name_re, runs):
    """Replace the runs of one caption, keeping the deck's run formatting (dim text, bold white highlights)."""
    xml = deck.s(part)
    m = re.search(r'(<p:sp><p:nvSpPr><p:cNvPr id="\d+" name="%s"/>.*?<a:p><a:pPr[^>]*>.*?</a:pPr>)(.*?)(<a:endParaRPr)' % shape_name_re, xml, re.S)
    if not m:
        raise SystemExit(f'{part}: no shape named like {shape_name_re}')
    dim = '<a:rPr lang="en-US" sz="1300"><a:solidFill><a:schemeClr val="bg2"/></a:solidFill></a:rPr>'
    hi = '<a:rPr lang="en-US" sz="1300" b="1"><a:solidFill><a:schemeClr val="bg1"/></a:solidFill></a:rPr>'
    body = ''.join(f'<a:r>{hi if bold else dim}<a:t>{t}</a:t></a:r>' for t, bold in runs)
    deck.put(part, xml[:m.start(2)] + body + xml[m.end(2):])


def main():
    for f in (DECK_IN, SLIDES_IN):
        if not os.path.exists(f):
            sys.exit(f'missing {os.path.relpath(f)}' + (' (run: node build_results_slides.js --deck)' if f == SLIDES_IN else ''))
    deck, src = Deck(read_zip(DECK_IN)), read_zip(SLIDES_IN)
    content = deck.layout_named('CONTENT')

    # 1. Results: replace the side-by-side slide with the Speed and Cost slides
    old_sid, old_part = slide_with_text(deck, 'How long each method takes')
    src_order = [resolve('ppt/presentation.xml', parse_rels(txt(src, 'ppt/_rels/presentation.xml.rels'))[rid][1])
                 for rid in re.findall(r'<p:sldId id="\d+" r:id="([^"]+)"/>', txt(src, 'ppt/presentation.xml'))]
    for s in src_order:
        deck.insert_slide(src, s, old_sid, content)
    deck.remove_slide(old_part)

    # 2. Case study: dash greedy's patches and say so in the caption
    full = json.load(open(os.path.join(HERE, 'data', 'ttu_full.json')))
    quad = json.load(open(os.path.join(HERE, 'data', 'ttu_quad7.json')))
    _, full_part = slide_with_text(deck, 'Wiring a real campus')
    _, quad_part = slide_with_text(deck, 'Seven buildings, where we know the true cheapest')
    g = full['results']['greedy']
    n_full = dash_added_cables(deck, full_part, {**g, 'nodes': full['nodes']}, 'Greedy')
    set_runs(deck, full_part, r'Greedy caption #\d+', [
        (f'to connect all {len(full["nodes"])} buildings so no single cut breaks the network (', False),
        (f'{len(g["chosen"])} cables', True),
        (f'). Dashed: the {n_full} it added to patch its cheapest tree.', False)])
    g = quad['results']['greedy']
    n_quad = dash_added_cables(deck, quad_part, {**g, 'nodes': quad['nodes']}, 'Greedy')
    gap = 100 * (g['total_cost'] - quad['results']['brute_force']['total_cost']) / quad['results']['brute_force']['total_cost']
    set_runs(deck, quad_part, r'b1\|Greedy caption #\d+', [
        (f'{len(g["chosen"])} cables: ', False), (f'{round(gap)}% more', True),
        (f' than the optimum. Dashed: the {n_quad} it added to patch its cheapest tree.', False)])

    deck.write(OUT)
    print('wrote', os.path.relpath(OUT), f'({len(deck.slide_order())} slides)')


if __name__ == '__main__':
    main()
