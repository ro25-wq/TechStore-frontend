const { readInitialCoverage } = require('istanbul-lib-instrument')

module.exports = function (source) {
  const coverage = readInitialCoverage(source)
  if (!coverage) throw new Error('Missing Istanbul counters for ' + this.resourcePath)
  return 'module.exports = ' + JSON.stringify(coverage.coverageData)
}