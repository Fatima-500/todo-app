const { ApolloServer } = require('@apollo/server');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const {
  DynamoDBDocumentClient,
  PutCommand,
  ScanCommand,
  UpdateCommand,
} = require('@aws-sdk/lib-dynamodb');
const { v4: uuidv4 } = require('uuid');

const client = new DynamoDBClient({ region: process.env.REGION || 'us-east-1' });
const docClient = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.STORAGE_TODOTABLE_NAME || 'todos-dev';

const typeDefs = `#graphql
  type Todo {
    id: ID!
    name: String!
    description: String
    completed: Boolean!
  }
  type Query {
    getTodos: [Todo]
  }
  type Mutation {
    addTodo(name: String!, description: String): Todo
    toggleTodo(id: ID!): Todo
  }
`;

const resolvers = {
  Query: {
    getTodos: async () => {
      try {
        const result = await docClient.send(
          new ScanCommand({ TableName: TABLE_NAME })
        );
        return result.Items || [];
      } catch (err) {
        console.error('getTodos error:', err);
        throw err;
      }
    },
  },
  Mutation: {
    addTodo: async (_, { name, description }) => {
      try {
        const newTodo = {
          id: uuidv4(),
          name,
          description: description || '',
          completed: false,
        };
        await docClient.send(
          new PutCommand({ TableName: TABLE_NAME, Item: newTodo })
        );
        return newTodo;
      } catch (err) {
        console.error('addTodo error:', err);
        throw err;
      }
    },
    toggleTodo: async (_, { id }) => {
      try {
        const result = await docClient.send(
          new UpdateCommand({
            TableName: TABLE_NAME,
            Key: { id },
            UpdateExpression: 'SET completed = :c',
            ExpressionAttributeValues: { ':c': true },
            ReturnValues: 'ALL_NEW',
          })
        );
        return result.Attributes;
      } catch (err) {
        console.error('toggleTodo error:', err);
        throw err;
      }
    },
  },
};

const server = new ApolloServer({ typeDefs, resolvers });
let isStarted = false;

exports.handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;

  console.log(`EVENT: ${JSON.stringify(event)}`);

  if (!isStarted) {
    await server.start();
    isStarted = true;
  }

  const body = typeof event.body === 'string'
    ? JSON.parse(event.body)
    : event.body;

  const response = await server.executeOperation({
    query: body.query,
    variables: body.variables || {},
    operationName: body.operationName,
  });

  const result = response.body.singleResult || response.body;

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': '*',
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    },
    body: JSON.stringify(result),
  };
};