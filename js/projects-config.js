// ====================================================
// PROJECTS CATALOG & GRID LAYOUT CONTROLS
// Add new project cards, edit card titles, change per-card
// button links, and customize grid spacing here.
// ====================================================

// ----------------------------------------------------
// PROJECT CARDS CATALOG
// Define each card's title, revealed label, and destination routes.
// Add image/media paths here later when ready!
//
// 💡 LEARNER GUIDE FOR BUTTON MODES:
// - 3 Buttons: Provide sqA, sqB, and sqC in routes
// - 2 Buttons: Provide only sqB and sqC, OR sqA and sqB
// - 1 Button: Provide only sqB
// ----------------------------------------------------
const projects = [
  {
    title: 'Sticker OS',
    label: 'Project 1',
    // 3 Buttons: sqA, sqB, sqC (uses flapOpenState3)
    // Uses default signature green: #1A885C
    routes: { sqA: 'summary.html', sqB: 'project1.html', sqC: 'media.html' }
  },
  {
    title: 'Project B',
    label: 'Project 2',
    // 2 Buttons: sqB, sqC (uses flapOpenState2_BC, hides sqA)
    routes: { sqC: 'summary.html', sqB: 'project1.html' }
  },
  {
    title: 'Project C',
    label: 'Project 3',
    // 1 Button: sqB (uses flapOpenState1, hides sqA and sqC)
    routes: { sqB: 'project1.html' }
  },
  {
    title: 'Project D',
    label: 'Project 4',
    // 3 Buttons: sqA, sqB, sqC (uses flapOpenState3)
    // Uses default signature green: #1A885C
    routes: { sqA: 'summary.html', sqB: 'project1.html', sqC: 'media.html' }
  }
];

// ----------------------------------------------------
// PROJECT CARDS GRID SPACING & PADDING CONTROLS
// Adjust the spacing and space above the cards for the sticker
// ----------------------------------------------------
const gridProps = {
  paddingTop: 180,            // Top padding in px (space above project cards)
  paddingBottom: 64,          // Bottom padding in px
  paddingX: 2,               // Horizontal padding on mobile (px)
  gap: 32                     // Gap between cards in px (2rem)
};
