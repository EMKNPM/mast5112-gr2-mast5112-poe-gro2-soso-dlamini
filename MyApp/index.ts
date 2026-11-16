import { registerRootComponent } from 'expo';

import App from './App';
import { StyleSheet } from 'react-native';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },

  MainPicture: {
    padding: 40,
    justifyContent: 'center',
    alignContent: 'center',
  },
  ImageSize: {
    width: 350,
    height: 350
  }
});
