// Local development entry point. Vercel uses the root index.js instead.
const app = require('../index');
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`School Manager running at http://localhost:${PORT}`));
