
import ResourcePage from '../components/layout/common/ResourcePage';

const PropertiesPage = () => (
  <ResourcePage
    title="Properties"
    description="Explore available properties and listings."
    endpoint="/api/properties"
  />
);

export default PropertiesPage;
