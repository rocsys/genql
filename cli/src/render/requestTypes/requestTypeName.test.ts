import { toClientSchema } from '../../testHelpers/render'
import { requestTypeName } from './requestTypeName'

test('does not collide with schema type names', async () => {
    const schema = await toClientSchema(/* GraphQL */ `
        type Operation {
            id: ID
        }

        type OperationGenqlSelection {
            id: ID
        }

        type Query {
            a: Operation
            b: OperationGenqlSelection
        }
    `)

    expect(requestTypeName(schema.getType('Operation')!, schema)).toBe(
        'OperationGenqlSelectionGenqlSelection',
    )
    expect(requestTypeName(schema.getType('OperationGenqlSelection')!, schema)).toBe(
        'OperationGenqlSelectionGenqlSelectionGenqlSelection',
    )
})

test('keeps request-suffixed entity names valid', async () => {
    const schema = await toClientSchema(/* GraphQL */ `
        type OperationRequest {
            name: String
        }

        type Query {
            operationRequest: OperationRequest
        }
    `)

    expect(requestTypeName(schema.getType('OperationRequest')!, schema)).toBe(
        'OperationRequestGenqlSelection',
    )
})
