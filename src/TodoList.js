import React, { useState } from 'react';
import { useQuery, useMutation, gql } from '@apollo/client';

const GET_TODOS = gql`
  query GetTodos {
    getTodos {
      id
      name
      description
      completed
    }
  }
`;

const ADD_TODO = gql`
  mutation AddTodo($name: String!, $description: String) {
    addTodo(name: $name, description: $description) {
      id
      name
      description
      completed
    }
  }
`;

const TOGGLE_TODO = gql`
  mutation ToggleTodo($id: ID!) {
    toggleTodo(id: $id) {
      id
      completed
    }
  }
`;

function TodoList() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const { loading, error, data } = useQuery(GET_TODOS);

  const [addTodo] = useMutation(ADD_TODO, {
    refetchQueries: [{ query: GET_TODOS }],
  });

  const [toggleTodo] = useMutation(TOGGLE_TODO, {
    refetchQueries: [{ query: GET_TODOS }],
  });

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    await addTodo({ variables: { name, description } });
    setName('');
    setDescription('');
  };

  if (loading) return <p>Loading todos...</p>;
  if (error)   return <p>Error: {error.message}</p>;

  return (
    <div style={{ maxWidth: 600, margin: '0 auto', padding: '20px' }}>
      <form onSubmit={handleAdd} style={{ marginBottom: 24 }}>
        <div style={{ marginBottom: 8 }}>
          <input
            type="text"
            placeholder="Todo name (required)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{ width: '100%', padding: 8, fontSize: 16 }}
            required
          />
        </div>
        <div style={{ marginBottom: 8 }}>
          <input
            type="text"
            placeholder="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            style={{ width: '100%', padding: 8, fontSize: 16 }}
          />
        </div>
        <button type="submit" style={{ padding: '8px 20px', fontSize: 16 }}>
          Add Todo
        </button>
      </form>

      {data.getTodos.length === 0 && <p>No todos yet. Add one above!</p>}

      <ul style={{ listStyle: 'none', padding: 0 }}>
        {data.getTodos.map((todo) => (
          <li
            key={todo.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 0',
              borderBottom: '1px solid #eee',
              textDecoration: todo.completed ? 'line-through' : 'none',
              color: todo.completed ? '#aaa' : 'inherit',
            }}
          >
            <input
              type="checkbox"
              checked={todo.completed}
              onChange={() => toggleTodo({ variables: { id: todo.id } })}
            />
            <div>
              <strong>{todo.name}</strong>
              {todo.description && (
                <p style={{ margin: 0, fontSize: 14, color: '#666' }}>
                  {todo.description}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default TodoList;