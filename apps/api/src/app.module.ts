import { OperatorStatusController } from './platform-integration/operator-status.controller.js';
import { OperatorStatusService } from './platform-integration/operator-status.service.js';
import { PlatformPairingController } from './platform-integration/pairing.controller.js';
import { PlatformPairingService } from './platform-integration/pairing.service.js';
import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { InvestigationService } from './platform-integration/investigation.service.js';
import { InvestigationController } from './platform-integration/investigation.controller.js';
import { IncidentInbox } from './platform-integration/incident-inbox.service.js';
import { DatabaseModule } from './database/database.module.js';
import { TicketModule } from './tickets/ticket.module.js';
import { ConversationModule } from './conversation/conversation.module.js';
import { NotificationModule } from './notifications/notification.module.js';
import { AttachmentModule } from './attachments/attachment.module.js';
import { AiModule } from './ai/ai.module.js';
import { TranscriptionModule } from './transcription/transcription.module.js';
import { ReportingModule } from './reporting/reporting.module.js';
import { OrganizationModule } from './organization/organization.module.js';
import { KnowledgeModule } from './knowledge/knowledge.module.js';
import { SlaModule } from './sla/sla.module.js';
import { HealthController } from './health.controller.js';
import { HealthService } from './health.service.js';
import { QueueWorker } from './jobs/queue.worker.js';
import { EmailModule } from './email/email.module.js';
import { TicketIntakeModule } from './ticket-intake/ticket-intake.module.js';
import { OrganizationApplicationModule } from './organization-applications/organization-application.module.js';
import { DirectoryConnectorModule } from './directory/directory-connector.module.js';
import { CommercialModule } from './commercial/commercial.module.js';
import { AssistModule } from './assist/assist.module.js';
import { AppearanceModule } from './appearance/appearance.module.js';
import { ProductHelpModule } from './help/help.module.js';
import { PersonalSupportModule } from './personal-support/personal-support.module.js';
import { PersonalCapacityModule } from './personal-capacity/personal-capacity.module.js';
import { PersonalPaymentModule } from './personal-payments/personal-payment.module.js';
import { ObservabilityHubModule } from './observability/hub.module.js';
import { TicketDraftModule } from './ticket-drafts/ticket-draft.module.js';

@Module({
  imports: [DatabaseModule, AuthModule, TicketModule, NotificationModule, ConversationModule, AttachmentModule, AiModule, TranscriptionModule, ReportingModule, OrganizationModule, KnowledgeModule, SlaModule, EmailModule, TicketIntakeModule, TicketDraftModule, OrganizationApplicationModule, DirectoryConnectorModule, CommercialModule, AssistModule, AppearanceModule, ProductHelpModule, PersonalCapacityModule, PersonalPaymentModule, PersonalSupportModule, ObservabilityHubModule],
  controllers: [HealthController, InvestigationController, OperatorStatusController, PlatformPairingController],
  providers: [IncidentInbox, InvestigationService, OperatorStatusService, PlatformPairingService, HealthService, QueueWorker],
})
export class AppModule {}
