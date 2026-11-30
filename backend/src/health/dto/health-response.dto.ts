export type ServiceStatus = 'up' | 'down';





export class HealthResponseDto {
  status: 'ok' | 'degraded';
  timestamp: string;
  services: {
    database: ServiceStatus;
    redis: ServiceStatus;
  };
}
