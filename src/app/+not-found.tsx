import { Redirect } from 'expo-router';

// Ukendte adresser sendes til forsiden (bruges også i web-forhåndsvisningen)
export default function NotFound() {
  return <Redirect href="/" />;
}
