# Dollar cost model for the TTU case study

_Researched 2026-11-19; figures verified and updated 2026-11-28. These are planning estimates from published industry surveys and contractor guides, not quotes for Tennessee Tech. Real costs need a site survey and local bids._

## Formula

For a link between two buildings:

```text
cost_usd = route_length_ft × (civil_per_ft + cable_per_ft) + per_link_fixed
route_length_ft = straight-line distance (m) × 3.28084 × route_factor
```

- **civil_per_ft** covers the underground construction: trenching or directional boring, conduit and labor. This is most of the cost.
- **cable_per_ft** is the outdoor single-mode fiber itself.
- **per_link_fixed** is the per-link cost that doesn't scale with length, such as termination, splicing and testing. Because of this fixed cost, an extra link is never free, even between neighboring buildings. That can change which design is cheapest compared with a pure-distance model.
- **route_factor** (default 1.0) is an assumption. Real cable follows walkways and avoids buildings, so the actual route is longer than a straight line.

Use `python3 scripts/sim/make_network.py <csv> <out> --cost usd --scenario low|median|high [--route-factor 1.3]`.

## Scenarios

Checked on 2026-11-28 against the source pages, which were downloaded and read. The quotes are verbatim.

| Parameter | Low | Median (default) | High | Source and what it says |
|---|---:|---:|---:|---|
| civil_per_ft | $12.00 | $16.25 | $23.25 | [2] reports the FBA/Cartesian survey. **Verified.** Trenching: "the cheapest construction method for underground deployments, with a median cost of $12 per foot." Overall: "the median cost for underground deployments is $16.25 per foot." Urban: "The median underground deployment cost in urban areas (with more than 50 homes per mile) is $23.25 per foot." |
| cable_per_ft | $0.92 | $2.50 | $7.00 | **Updated.** The old $0.35–$0.92 range is real ([3a], [3c]: "Single-mode OS2 (bulk) $0.35 to $0.92"), but both pages say "Steel-armored and direct-burial cable costs more than the ranges above." So that range is now only the low case. Median: [3d] lists "Singlemode Distribution Outdoor Burial, CST Armored $2.50" average per foot (24-fiber). High: the same table's "Singlemode Distribution Indoor/Outdoor Plenum, ILA Armored $7.00". |
| per_link_fixed | $444 | $786 | $1,128 | **Updated.** The old $1,500–$3,500 per building-to-building link figure appears in none of the sources. It is rebuilt from [3b]'s per-strand prices for a 12-strand link: "Fusion splice, both ends $25–$65 per strand" plus "OTDR test certification, both ends $12–$29 per strand". That gives 12 × ($25 + $12) = $444 low, 12 × ($45 + $20.50) = $786 at the midpoints, and 12 × ($65 + $29) = $1,128 high. Termination panels and pull labor are not included, because [3b] doesn't price them per link. |

[2] also says "providers said rocky terrain was the most expensive environment for deploying fiber ($20 per foot). Soft earth was the cheapest at $10 per foot."

## Caveats (say these on the slide)

- The FBA figures come from broadband deployments, not university campuses. Campus work under sidewalks, roads and existing utilities may cost more. In the survey, rocky terrain cost about twice soft earth ($20 vs. $10 per foot) [2], and Cookeville sits on limestone.
- The per-link fixed cost covers splicing and testing only. It is the weakest number here, which is why we test three scenarios.
- **Not included:**
  - network switches and optics in each building
  - building entry work
  - permits, design, and project management
  - existing TTU conduit that could be reused, which would lower costs a lot.
- The model compares designs fairly because the same estimate applies to every algorithm. It doesn't predict TTU's real budget.

## Sources

1. Fiber Broadband Association, "The Costs for Deploying Fiber" (2024). https://fiberbroadband.org/2024/03/12/the-costs-for-deploying-fiber/ This page refused automated downloads (HTTP 403) on 2026-11-28, so its figures were checked through [2], which reports the same FBA/Cartesian study.
2. Linda Hardesty, "Cartesian, FBA calculate underground fiber to cost 2x more than aerial," Fierce Network, Jan 25, 2024. https://www.fierce-network.com/broadband/underground-fiber-drives-deployment-costs
3. Contractor and vendor pricing guides, read on 2026-11-28:
   - [3a] The Network Installers, "Cost of Fiber Optic Cable: Pricing Guide (2026)", Aug 28, 2026. https://thenetworkinstallers.com/blog/cost-of-fiber-optic-cable/
   - [3b] SRS Networks, fiber optic installation cost (2026 national planning ranges). https://srsnetworks.com/fiber-optic-installation-cost
   - [3c] CLR Networks, "Cost of Fiber Optic Cable: What You Need to Know." https://clrnet.net/cost-of-fiber-optic-cable/
   - [3d] Cables Plus USA, "Fiber optic cable cost" (bulk cable cost table). https://store.cablesplususa.com/cabling-insider-blog/fiber-optic-cable-cost/

These are planning estimates for comparing designs, not a quote for TTU.
