const { updateSources } = require("../../lib/updater");

updateSources()
  .then((items) => {
    console.log(`Updated ${items.length} external knowledge items.`);
  })
  .catch((error) => {
    console.error("Failed to update sources:", error);
    process.exitCode = 1;
  });
