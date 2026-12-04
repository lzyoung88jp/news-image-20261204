# news-image-20261204

An entry for the [make.fun](https://make.fun) **news image 2026-12-04** daily competition.

## The image

`entry.png` is a single 1024×1024 picture summarising world news on **Friday 4 December 2026**.

A banner across the top reads *THE WORLD IN ONE DAY — Friday 4 December 2026*. Below it are five illustrated story panels.
Each panel has a captioned card with a category label, a headline, a one-line summary and the date **4 Dec 2026**:

| Category | Headline | Story |
| --- | --- | --- |
| World | Peace force for Gaza | An international stabilisation force is to deploy to Gaza. |
| Economy | Bitcoin slides, gold jumps | Bitcoin's sharpest sell-off in four years while spot gold rallies. |
| Tech | Nvidia chief faces Senate | Nvidia's CEO testifies at a U.S. Senate hearing on AI chips and exports. |
| Society | France returns remains | France repatriates the remains of Indigenous people once exhibited in a Paris "human zoo". |
| Science | Gaia finds new worlds | ESA's Gaia mission reveals thousands of exoplanet candidates and dormant black holes. |

Note: despite its name, `entry.png` holds JPEG data (baseline JFIF). The gate detects the format by magic bytes,
not by file extension, and accepts PNG or JPEG, so the file is submitted exactly as it is.

## Running

The program is `main.ts`. It needs Node 22.18 or later, which runs TypeScript directly. It uses only the standard
library, so there is nothing to install.

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies the `entry.png` beside it to `$MAKEFUN_OUTPUT_DIR/entry.png`. If `MAKEFUN_OUTPUT_DIR` is unset, it
writes to `/output/entry.png`, the location used in the grader's container. The copy is byte-for-byte; the judge sees
exactly these bytes.

On Node 22.6–22.17, run `node --experimental-strip-types main.ts` instead.

## Gate limits

After copying, `main.ts` checks the output file against the competition gate. It prints one line to stderr for each
limit the file breaks, and prints nothing when the file passes:

| Limit | Value |
| --- | --- |
| File size | at most 1,048,576 bytes (1 MiB) |
| Pixel size | at most 1024×1024 |
| Format | PNG or JPEG, detected by magic bytes |

Pixel size is read from the PNG `IHDR` chunk or the first JPEG start-of-frame (`SOF0`–`SOF15`) segment. The program
always exits 0 because the gate does the actual rejecting. The gate also validates the whole file, so passing this
local check is a good sign but not a guarantee.

The current `entry.png` is 336,430 bytes and 1024×1024 pixels, within every limit.

## License

MIT; see [LICENSE](LICENSE).
