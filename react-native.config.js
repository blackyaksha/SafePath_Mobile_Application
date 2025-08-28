module.exports = {
    dependencies: {
      'react-native-vector-icons': {
        platforms: {
          android: null, // Prevent auto-linking for vector icons if custom linking is needed
        },
      },
      'react-native-maps': {
        platforms: {
          android: null, // Prevent auto-linking if using manual setup
        },
      },
    },
  };
  