import React from 'react';
import { ApolloProvider } from '@apollo/client';
import client from './apolloClient';
import TodoList from './TodoList';
import './App.css';

function App() {
  return (
    <ApolloProvider client={client}>
      <div className="App">
        <h1>My Todo App</h1>
        <TodoList />
      </div>
    </ApolloProvider>
  );
}

export default App;