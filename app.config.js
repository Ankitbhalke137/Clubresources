/**
 * Firebase's `google-services.json` carries the project API key, so it is not
 * committed. Builds get it from the `GOOGLE_SERVICES_JSON` file environment
 * variable on EAS (`eas env:list --environment production`); local runs fall
 * back to the copy sitting next to this file.
 */
const appJson = require('./app.json');

module.exports = ({ config }) => {
  const expo = config ?? appJson.expo;

  return {
    ...expo,
    android: {
      ...expo.android,
      googleServicesFile: process.env.GOOGLE_SERVICES_JSON || './google-services.json',
    },
  };
};
