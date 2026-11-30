import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import type { Actor, Ticket } from '../src/App';
import { AssistCaseWorkspace } from '../src/AssistCaseWorkspace';
import { TicketDetailPro } from '../src/TicketDetailPro';
import '../src/styles.css';
import '../src/design-system.css';

const actor={
  session:{accessToken:'local-fixture',user:{id:'tester'}},
  organizationId:'local-fixture-org',
  membership:{workspace_type:'ORGANIZATION'},
} as Actor;
const ticket={
  id:'fixture',title:'تیکت آزمایشی',description:'شرح آزمایشی',status:'OPEN',
  priority:'NORMAL',ticket_number:15,created_at:'2026-01-01T00:00:00Z',
} as Ticket;

createRoot(document.getElementById('root')!).render(<MemoryRouter>
  {location.search==='?assist'
    ? <AssistCaseWorkspace actor={actor}/>
    : <TicketDetailPro actor={actor} ticket={ticket} staff manager={false} onBack={()=>{}} onRefresh={()=>{}}/>}
</MemoryRouter>);
