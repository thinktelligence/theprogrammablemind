const { knowledgeModule, where } = require('./runtime').theprogrammablemind
const { defaultContextCheckProperties } = require('./helpers')
const tests = require('./linear_orderings.test.json')
const instance = require('./linear_orderings.instance.json')
const pos = require('./pos')
const gdefaults = require('./gdefaults')
const sdefaults = require('./sdefaults')

const config = {
  operators: [
    "([linearlyOrdered])",
    "(value [linearlyOrderedRange|to] value)",
    "(<betweenLOR|between> (linearlyOrderedRange))",
    "(([betweenLORA|between]) value [linearlyOrderedRangeAnd|and] value)",
    "([linearlyOrderedRange|])",
    // "([fromLO|from] (linearlyOrdered/*) (to/*) (linearlyOrdered/*))",
    // "at least (linearlyOrdered/*)",
    // "at most (linearlyOrdered/*)",
  ],
  bridges: [
    {
      id: "linearlyOrdered",
      initial: { rangeableWith: ['linearlyOrdered'] },
    }, 
    {
      id: "betweenLOR",
      after: ['linearlyOrderedRange'],
      enhanced_associations: true,
      bridge: `{
        ...next(after[0]),
        between: operator,
        interpolate: append([{ property: 'between' }], after[0].interpolate)
      }`,
    }, 
    {
      id: "betweenLORA",
      enhanced_associations: true,
    }, 
    {
      id: "linearlyOrderedRangeAnd",
      before: ['preposition'],
      // isA: ['queryable'],
      selector: {
        match: "applicable",
        left: [ 
          { pattern: '(@<= betweenLORA)' },
          { pattern: '(@<= linearlyOrdered && @<=contexts[1].rangeableWith)' } 
        ],
        right: [ { pattern: '(@<= linearlyOrdered && @<=contexts[-1].rangeableWith)' } ],
      },
      enhanced_associations: true,
      bridge: `{
        ...next(operator),
        localHierarchy: [contexts[-1].marker.id],
        marker: find('linearlyOrderedRange'),
        between: contexts[-2],
        dead: true,
        operator: operator,
        ...project(contexts[-1], default(contexts[-1].floaters, [])),
        instance: or(contexts[-1].instance, contexts[1].instance),
        from: contexts[-1],
        to: contexts[1],
        interpolate: [{ property: 'between' }, { property: 'from' }, { property: 'operator' }, { property: 'to' }]
      }`,
      check: defaultContextCheckProperties(['between', 'to', 'from', 'types'])
    },
    {
      id: "linearlyOrderedRange",
      // isA: ['number'],
      before: ['preposition'],
      //isA: ['queryable'],
      selector: {
        match: "applicable",
        left: [ { pattern: '(@<= linearlyOrdered && @<=contexts[1].rangeableWith)' } ],
        right: [ { pattern: '(@<= linearlyOrdered && @<=contexts[-1].rangeableWith)' } ],
      },
      enhanced_associations: true,
      bridge: `{
        ...next(operator),
        localHierarchy: [before[0].marker.id],
        operator: operator,
        ...project(before[0], default(before[0].floaters, [])),
        instance: or(before[0].instance, after[0].instance),
        from: before[0],
        to: after[0],
        interpolate: [{ property: 'from' }, { property: 'operator' }, { property: 'to' }]
      }`,
      check: defaultContextCheckProperties(['to', 'from', 'types'])
    },
  ],
  semantics: [
    {
      where: where(),
      match: ({context, debug}) => context.marker == 'unify' && context.terms[0].marker == 'linearlyOrderedRange',
      apply: async ({context, resolveEvaluate, compare, callId}) => {
        const { from, to } = context.terms[0]
        const value = context.terms[1]
        const f = await compare(from, value)
        const t = await compare(value, to)
        if (f && t && f !== '>' && t !== '>') {
          resolveEvaluate(context, value)
        } else {
          resolveEvaluate(context, false)
        }
      }
    },
  ],
};

function initializer({objects, config, isModule}) {
  config.addArgs(
    ({e, toEValue}) => ({
      compare: async (left, right) => {
        const v = await e({ marker: 'linearlyOrderedCompare', left, right })
        if (v.evalue?.marker !== 'undefined') {
          return v.evalue
        }
      }
    })
  )
}

const template = {
  configs: [
    config,
    ({config}) => {
      if (config.exists('queryable')) {
        config.addHierarchy('linearlyOrderedRange', 'queryable')
        config.addHierarchy('linearlyOrderedRangeAnd', 'queryable')
      }
      if (config.exists('list')) {
        config.updateBridge('list', ({ bridge }) => {
          if (!bridge.preferOver) {
            bridge.preferOver = []
          }
          bridge.preferOver.push("linearlyOrderedRangeAnd")
        })
      }
    }
  ]
}

knowledgeModule( { 
  config: { name: 'linear_orderings' },
  template,
  includes: [pos, gdefaults, sdefaults],
  initializer,
  instance,
  module,
  description: 'talking about linear orderings',
  test: {
    name: './linear_orderings.test.json',
    contents: tests,
  },
})
