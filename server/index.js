const { createApp } = require('./app');

const PORT = process.env.PORT || 8000;

createApp().listen(PORT, (err) => {
	if (err) throw err;
	console.log(`Media player is running on port ${PORT}`);
});
