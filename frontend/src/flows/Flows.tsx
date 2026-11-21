import { useApp } from '../store';
import SignIn from './SignIn';
import Onboarding from './Onboarding';
import NoBuilding from './NoBuilding';
import CreateBuilding from './CreateBuilding';

// The full-screen flows sit on top of the app, which stays mounted underneath (the 3D building, the translator and the other scripts
// need its markup from the first render). Which one is in front depends on who is signed in and where they are.
export default function Flows() {
  const { stage } = useApp();
  if (stage === 'signin') return <SignIn />;
  if (stage === 'onboarding') return <Onboarding />;
  if (stage === 'nobuilding') return <NoBuilding />;
  if (stage === 'create') return <CreateBuilding />;
  if (stage === 'loading') return <div className="flow solo" aria-busy="true"><main className="flow-main"><div className="wordmark big">buildy</div></main></div>;
  return null;
}
