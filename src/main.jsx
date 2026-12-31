import React from 'react';

import ReactDOM from 'react-dom/client';

import App from './App.jsx';

import './style.css';

class ErrorBoundary extends React.Component {

  constructor(props) {

    super(props);

    this.state = { error: null };

  }

  static getDerivedStateFromError(error) {

    return { error: error.message };

  }

  render() {

    if (this.state.error) {

      return (

        <div style={{ padding: 25, color: 'red' }}>

          <h2>Family Days Out error</h2>

          <p>{this.state.error}</p>

        </div>

      );

    }

    return this.props.children;

  }

}

ReactDOM.createRoot(document.getElementById('root')).render(

  <ErrorBoundary>

    <App />

  </ErrorBoundary>

);
