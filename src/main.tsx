import { render } from 'preact';
import { App } from './ui/App';
import { PaintDefs } from './ui/Locks';
import './ui/styles.css';

const root = document.getElementById('app');
if (root)
  render(
    <>
      <PaintDefs />
      <App />
    </>,
    root,
  );
