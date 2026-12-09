
import ResourcePage from '../components/layout/common/ResourcePage';

const BusinessesPage = () => (
  <ResourcePage
    title="Local Businesses"
    description="Discover businesses and services in your community."
    endpoint="/api/businesses"
  />
);

export default BusinessesPage;
