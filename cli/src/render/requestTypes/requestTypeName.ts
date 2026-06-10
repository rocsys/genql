import { GraphQLNamedType, GraphQLSchema } from 'graphql'

const REQUEST_TYPE_SUFFIX = 'GenqlSelection'
const requestTypeNamesBySchema = new WeakMap<GraphQLSchema, Map<string, string>>()

const buildRequestTypeNames = (schema: GraphQLSchema) => {
    const typeNames = Object.keys(schema.getTypeMap()).sort()
    const takenNames = new Set(typeNames)
    const requestTypeNames = new Map<string, string>()

    for (const typeName of typeNames) {
        let requestName = `${typeName}${REQUEST_TYPE_SUFFIX}`
        while (takenNames.has(requestName)) {
            requestName = `${requestName}${REQUEST_TYPE_SUFFIX}`
        }
        requestTypeNames.set(typeName, requestName)
        takenNames.add(requestName)
    }

    return requestTypeNames
}

const getRequestTypeNames = (schema: GraphQLSchema) => {
    let names = requestTypeNamesBySchema.get(schema)
    if (!names) {
        names = buildRequestTypeNames(schema)
        requestTypeNamesBySchema.set(schema, names)
    }
    return names
}

export const requestTypeName = (
    type?: GraphQLNamedType,
    schema?: GraphQLSchema,
) => {
    if (!type) return ''
    if (!schema) return `${type.name}${REQUEST_TYPE_SUFFIX}`
    return getRequestTypeNames(schema).get(type.name) || `${type.name}${REQUEST_TYPE_SUFFIX}`
}
