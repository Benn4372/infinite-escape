import { render } from 'preact';
import { App } from './ui/App';
import { PaintDefs } from './ui/Locks';
import './ui/styles.css';

// A click should leave no mark on the picture: pressing a thing in it neither
// focuses it nor selects anything. The keyboard still does, and shows where it is.
document.addEventListener('mousedown', (e) => {
  if ((e.target as Element).closest?.('.stage, .puzzle-svg')) e.preventDefault();
});

const root = document.getElementById('app');
if (root)
  render(
    <>
      <PaintDefs />
      <App />
    </>,
    root,
  );
