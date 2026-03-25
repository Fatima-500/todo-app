const express = require('express');
const bodyParser = require('body-parser');
const serverlessHttp = require('serverless-http');
const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@apollo/server/express4');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const {
  DynamoDBDocumentClient,
  PutCommand,
  ScanCommand,
  GetCommand,
  UpdateCommand,
} = require('@aws-sdk/lib-dynamodb');
const { v4: uuidv4 } = require('uuid');

const app = express();
const ddbClient = new DynamoDBClient({ region: process.env.REGION || 'us-east-1' });
const docClient = DynamoDBDocumentClient.from(ddbClient);
const TABLE_NAME = process.env.STORAGE_TODOTABLE_NAME || 'todos';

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
      const result = await docClient.send(new ScanCommand({ TableName: TABLE_NAME }));
      return result.Items || [];
    },
  },
  Mutation: {
    addTodo: async (_, { name, description }) => {
      const newTodo = {
        id: uuidv4(),
        name,
        description: description || '',
        completed: false,
      };

      await docClient.send(new PutCommand({ TableName: TABLE_NAME, Item: newTodo }));
      return newTodo;
    },
    toggleTodo: async (_, { id }) => {
      const current = await docClient.send(
        new GetCommand({
          TableName: TABLE_NAME,
          Key: { id },
        })
      );

      const currentCompleted = current.Item?.completed ?? false;

      const result = await docClient.send(
        new UpdateCommand({
          TableName: TABLE_NAME,
          Key: { id },
          UpdateExpression: 'SET completed = :completed',
          ExpressionAttributeValues: {
            ':completed': !currentCompleted,
          },
          ReturnValues: 'ALL_NEW',
        })
      );

      return result.Attributes;
    },
  },
};

const server = new ApolloServer({ typeDefs, resolvers });
let isServerStarted = false;

async function startServer() {
  if (isServerStarted) {
    return;
  }

  await server.start();
  app.use(bodyParser.json());
  app.use('/graphql', expressMiddleware(server));
  isServerStarted = true;
}

const expressHandler = serverlessHttp(app);

module.exports.handler = async (event, context) => {
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': '*',
        'Access-Control-Allow-Methods': 'OPTIONS,GET,POST',
      },
      body: '',
    };
  }

  await startServer();
  const response = await expressHandler(event, context);

  return {
    ...response,
    headers: {
      ...(response.headers || {}),
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': '*',
      'Access-Control-Allow-Methods': 'OPTIONS,GET,POST',
    },
  };
};
