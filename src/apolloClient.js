import { ApolloClient, InMemoryCache, createHttpLink } from '@apollo/client';
import awsExports from './aws-exports';

const apiEndpoint =
  awsExports?.aws_cloud_logic_custom?.[0]?.endpoint ||
  process.env.REACT_APP_GRAPHQL_ENDPOINT ||
  '';

const client = new ApolloClient({
  link: createHttpLink({ uri: `${apiEndpoint.replace(/\/$/, '')}/graphql` }),
  cache: new InMemoryCache(),
});

export default client;