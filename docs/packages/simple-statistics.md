# `simple-statistics`

- **Installed Version**: `8.0.1` (`package.json` range: `^8.0.1`)
- **Dependency Type**: `dependency`
- **Description**: Simple Statistics
- **License**: `ISC`
- **Project Usage**: Not directly imported in `src/` (CLI, config, peer, or unused)

## Package Entrypoints & Exports

- **Main**: `dist/simple-statistics.cjs`
- **Module (ESM)**: `dist/simple-statistics.mjs`
- **Types**: `index.d.ts`
- **Export Subpaths**: `simple-statistics/package.json`, `simple-statistics`

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `simple-statistics` | `addToMean` | `(mean: number, n: number, newValue: number) => number` | https://simple-statistics.github.io/docs/#addtomean |
| `simple-statistics` | `chunk` | `(x: readonly T[], chunkSize: number) => T[][]` | https://simple-statistics.github.io/docs/#chunk |
| `simple-statistics` | `ckmeans` | `(x: readonly number[], nClusters: number) => number[][]` | https://simple-statistics.github.io/docs/#ckmeans |
| `simple-statistics` | `ckmeansBreaks` | `(x: readonly number[], nClasses: number) => number[]` | https://simple-statistics.github.io/docs/#ckmeansbreaks |
| `simple-statistics` | `coefficientOfVariation` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#coefficientofvariation |
| `simple-statistics` | `combinations` | `(x: readonly T[], k: number) => T[][]` | https://simple-statistics.github.io/docs/#combinations |
| `simple-statistics` | `combinationsReplacement` | `(x: readonly T[], k: number) => T[][]` | https://simple-statistics.github.io/docs/#combinationsreplacement |
| `simple-statistics` | `combineMeans` | `(mean1: number, n1: number, mean2: number, n2: number) => number` | https://simple-statistics.github.io/docs/#combinemeans |
| `simple-statistics` | `combineVariances` | `(variance1: number, mean1: number, n1: number, variance2: number, mean2: number, n2: number) => number` | https://simple-statistics.github.io/docs/#combinevariances |
| `simple-statistics` | `equalIntervalBreaks` | `(x: readonly number[], nClasses: number) => number[]` | https://simple-statistics.github.io/docs/#equalintervalbreaks |
| `simple-statistics` | `extent` | `(x: readonly number[]) => [number, number]` | https://simple-statistics.github.io/docs/#extent |
| `simple-statistics` | `extentSorted` | `(x: readonly number[]) => [number, number]` | https://simple-statistics.github.io/docs/#extent_sorted |
| `simple-statistics` | `geometricMean` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#geometricmean |
| `simple-statistics` | `harmonicMean` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#harmonicmean |
| `simple-statistics` | `interquartileRange` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#interquartilerange |
| `simple-statistics` | `iqr` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#interquartilerange |
| `simple-statistics` | `jenks` | `(data: readonly number[], nClasses: number) => number[] \| null` | https://simple-statistics.github.io/docs/#jenks |
| `simple-statistics` | `linearRegression` | `(data: readonly number[][]) => { m: number; b: number; }` | https://simple-statistics.github.io/docs/#linearregression |
| `simple-statistics` | `linearRegressionLine` | `(mb: { b: number; m: number; }) => (x: number) => number` | https://simple-statistics.github.io/docs/#linearregressionline |
| `simple-statistics` | `logAverage` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#log_average |
| `simple-statistics` | `max` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#max |
| `simple-statistics` | `maxSorted` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#maxsorted |
| `simple-statistics` | `average` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#mean |
| `simple-statistics` | `mean` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#mean |
| `simple-statistics` | `averageSimple` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#mean |
| `simple-statistics` | `meanSimple` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#mean |
| `simple-statistics` | `median` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#median |
| `simple-statistics` | `medianAbsoluteDeviation` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#medianabsolutedeviation |
| `simple-statistics` | `mad` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#medianabsolutedeviation |
| `simple-statistics` | `medianSorted` | `(sorted: readonly number[]) => number` | https://simple-statistics.github.io/docs/#mediansorted |
| `simple-statistics` | `min` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#min |
| `simple-statistics` | `minSorted` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#minsorted |
| `simple-statistics` | `mode` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#mode |
| `simple-statistics` | `modeFast` | `(x: T[]) => T` | https://simple-statistics.github.io/docs/#modefast |
| `simple-statistics` | `modeSorted` | `(sorted: readonly number[]) => number` | https://simple-statistics.github.io/docs/#modesorted |
| `simple-statistics` | `permutationsHeap` | `(elements: T) => T[]` | https://simple-statistics.github.io/docs/#permutationsheap |
| `simple-statistics` | `product` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#product |
| `simple-statistics` | `quantile` | `(x: readonly number[], p: number) => number` | https://simple-statistics.github.io/docs/#quantile |
| `simple-statistics` | `quantileRank` | `(x: readonly number[], value: number) => number` | https://simple-statistics.github.io/docs/#quantilerank |
| `simple-statistics` | `quantileRankSorted` | `(x: readonly number[], value: number) => number` | https://simple-statistics.github.io/docs/#quantileranksorted |
| `simple-statistics` | `quantileSorted` | `(x: readonly number[], p: number) => number` | https://simple-statistics.github.io/docs/#quantilesorted |
| `simple-statistics` | `rSquared` | `(x: readonly number[][], func: (x: number) => number) => number` | https://simple-statistics.github.io/docs/#rsquared |
| `simple-statistics` | `reservoirSample` | `(iterable: Iterable<T>, k: number, randomSource?: (() => number) \| undefined) => T[]` | https://simple-statistics.github.io/docs/#reservoirsample |
| `simple-statistics` | `rootMeanSquare` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#rootmeansquare |
| `simple-statistics` | `rms` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#rootmeansquare |
| `simple-statistics` | `sample` | `(x: T[], n: number, randomSource: () => number) => T[]` | https://simple-statistics.github.io/docs/#sample |
| `simple-statistics` | `sampleCorrelation` | `(x: readonly number[], y: readonly number[]) => number` | https://simple-statistics.github.io/docs/#samplecorrelation |
| `simple-statistics` | `sampleCovariance` | `(x: readonly number[], y: readonly number[]) => number` | https://simple-statistics.github.io/docs/#samplecovariance |
| `simple-statistics` | `sampleKurtosis` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#samplekurtosis |
| `simple-statistics` | `sampleRankCorrelation` | `(x: readonly number[], y: readonly number[]) => number` | https://simple-statistics.github.io/docs/#samplerankcorrelation |
| `simple-statistics` | `sampleSkewness` | `(x: readonly number[], biased?: boolean \| undefined) => number` | https://simple-statistics.github.io/docs/#sampleskewness |
| `simple-statistics` | `sampleStandardDeviation` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#samplestandarddeviation |
| `simple-statistics` | `sampleVariance` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#samplevariance |
| `simple-statistics` | `sampleWithReplacement` | `(x: T[], n: number, randomSource?: (() => number) \| undefined) => T[]` | https://simple-statistics.github.io/docs/#samplewithreplacement |
| `simple-statistics` | `scaledRootMeanSquare` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#scaledrootmeansquare |
| `simple-statistics` | `shuffle` | `(x: T, randomSource?: (() => number) \| undefined) => T` | https://simple-statistics.github.io/docs/#shuffle |
| `simple-statistics` | `shuffleInPlace` | `(x: T, randomSource?: (() => number) \| undefined) => T` | https://simple-statistics.github.io/docs/#shuffleinplace |
| `simple-statistics` | `standardDeviation` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#standarddeviation |
| `simple-statistics` | `subtractFromMean` | `(mean: number, n: number, value: number) => number` | https://simple-statistics.github.io/docs/#subtractfrommean |
| `simple-statistics` | `sum` | `(x: readonly number[]) => number` | https://simple-statistics.github.io/docs/#sum |

_Showing first 60 of 100 exported functions._

## Exported Classes & Constructors

| Subpath | Class | Constructor Signature | Key Members | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `simple-statistics` | `BayesianClassifier` | `() => BayesianClassifier` | `totalCount`, `data`, `train`, `score` | https://simple-statistics.github.io/docs/#bayesianclassifier |
| `simple-statistics` | `bayesian` | `() => BayesianClassifier` | `totalCount`, `data`, `train`, `score` | https://simple-statistics.github.io/docs/#bayesianclassifier |
| `simple-statistics` | `PerceptronModel` | `() => PerceptronModel` | `weights`, `bias`, `predict`, `train` | https://simple-statistics.github.io/docs/#perceptronmodel |
| `simple-statistics` | `perceptron` | `() => PerceptronModel` | `weights`, `bias`, `predict`, `train` | https://simple-statistics.github.io/docs/#perceptronmodel |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `simple-statistics` | `chiSquaredDistributionTable` | `{ 1: DistributionTable; 2: DistributionTable; 3: DistributionTable; 4: DistributionTable; 5: Dist...` | https://simple-statistics.github.io/docs/#chisquareddistributiontable |
| `simple-statistics` | `epsilon` | `number` | https://simple-statistics.github.io/docs/#epsilon |
| `simple-statistics` | `standardNormalTable` | `readonly number[]` | https://simple-statistics.github.io/docs/#standardnormaltable |

## Deprecations & Latest Approach

- No `@deprecated` JSDoc markers were found in the scanned `.d.ts` declarations for this installed version.
