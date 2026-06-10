import { GraphQLEnumType, GraphQLSchema, isEnumType } from 'graphql'
import { RenderContext } from '../common/RenderContext'
import { RUNTIME_LIB_NAME } from '../../config'
import { excludedTypes } from '../common/excludedTypes'

import camelCase from 'lodash/camelCase'
import { requestTypeName } from '../requestTypes/requestTypeName'

const renderClientCode = (ctx: RenderContext) => {
    const url = ctx.config?.endpoint ? `"${ctx.config.endpoint}"` : 'undefined'
    const fetchImport = ctx.config?.fetchImport
    return `
function(options${url ? '?' : ''}: ClientOptions): Client {
  return createClientOriginal({
      url: ${url},
      ${fetchImport ? `fetch,` : ''}
      ...options,
      queryRoot: typeMap.Query!,
      mutationRoot: typeMap.Mutation!,
      subscriptionRoot: typeMap.Subscription!,
  }) as any
}`
}

export const renderClientEsm = (schema: GraphQLSchema, ctx: RenderContext) => {
    const queryType = schema.getQueryType()
    const mutationType = schema.getMutationType()
    const subscriptionType = schema.getSubscriptionType()
    const fetchImport = ctx.config?.fetchImport || ''
    ctx.addCodeBlock(`
${fetchImport}
${renderClientTypesImports({ mutationType, queryType, schema, subscriptionType })}
  import { 
      linkTypeMap, 
      createClient as createClientOriginal, 
      generateGraphqlOperation,
      type FieldsSelection, type GraphqlOperation, type ClientOptions, GenqlError
  } from '${RUNTIME_LIB_NAME}'
  export type { FieldsSelection } from '${RUNTIME_LIB_NAME}'
  export { GenqlError }

  import types from './types'
  export * from './schema'
  const typeMap = linkTypeMap(types as any)

  ${renderClientType({ mutationType, queryType, schema, subscriptionType })}

  export const createClient = ${renderClientCode(ctx)}

  export const everything = {
    __scalar: true
  }
  `)

    if (queryType) {
        ctx.addCodeBlock(`
        export type QueryResult<fields extends ${requestTypeName(
            queryType,
            schema,
        )}> = FieldsSelection<${queryType.name}, fields>
        export const generateQueryOp: (fields: ${requestTypeName(
            queryType,
            schema,
        )} & { __name?: string }) => GraphqlOperation = function(fields) {
        return generateGraphqlOperation('query', typeMap.Query!, fields as any)
      }
    `)
    }
    if (mutationType) {
        ctx.addCodeBlock(`
        export type MutationResult<fields extends ${requestTypeName(
            mutationType,
            schema,
        )}> = FieldsSelection<${mutationType.name}, fields>
        export const generateMutationOp: (fields: ${requestTypeName(
            mutationType,
            schema,
        )} & { __name?: string }) => GraphqlOperation = function(fields) {
        return generateGraphqlOperation('mutation', typeMap.Mutation!, fields as any)
      }
    `)
    }
    if (subscriptionType) {
        ctx.addCodeBlock(`
        export type SubscriptionResult<fields extends ${requestTypeName(
            subscriptionType,
            schema,
        )}> = FieldsSelection<${subscriptionType.name}, fields>
        export const generateSubscriptionOp: (fields: ${requestTypeName(
            subscriptionType,
            schema,
        )} & { __name?: string }) => GraphqlOperation = function(fields) {
        return generateGraphqlOperation('subscription', typeMap.Subscription!, fields as any)
      }
    `)
    }
}

function renderClientTypesImports({
    queryType,
    mutationType,
    schema,
    subscriptionType,
}) {
    const imports: string[] = []
    if (queryType) {
        imports.push(
            requestTypeName(queryType, schema),
            queryType.name,
        )
    }

    if (mutationType) {
        imports.push(
            requestTypeName(mutationType, schema),
            mutationType.name,
        )
    }
    if (subscriptionType) {
        imports.push(
            requestTypeName(subscriptionType, schema),
            subscriptionType.name,
        )
    }
    if (imports.length > 0) {
        return `import type {${imports.join(',')}} from './schema'`
    }
    return ''
}

function renderClientType({ queryType, mutationType, schema, subscriptionType }) {
    let interfaceContent = ''

    if (queryType) {
        interfaceContent += `
      query<R extends ${requestTypeName(queryType, schema)}>(
          request: R & { __name?: string },
      ): Promise<FieldsSelection<${queryType.name}, R>>
      `
    }

    if (mutationType) {
        interfaceContent += `
      mutation<R extends ${requestTypeName(mutationType, schema)}>(
          request: R & { __name?: string },
      ): Promise<FieldsSelection<${mutationType.name}, R>>
      `
    }

    // TODO add subscription client again
    // if (subscriptionType) {
    //     interfaceContent += `
    //   subscription<R extends ${requestTypeName(subscriptionType, schema)}>(
    //       request: R & { __name?: string },
    //   ): Observable<FieldsSelection<${subscriptionType.name}, R>>
    //   `
    // }

    return `
  export interface Client {
      ${interfaceContent}
  }
  `
}
