import { httpClient } from '@/shared/api/httpClient';
import type {
  AuthResponseDto,
  DemoPersonaDto,
  LoginCommand,
  UserProfileDto,
} from '@/shared/types/api';

export async function getDemoPersonas(): Promise<DemoPersonaDto[]> {
  const { data } = await httpClient.get<DemoPersonaDto[]>('/api/v1/auth/demo-personas');
  return data;
}

export async function demoLogin(username: string): Promise<AuthResponseDto> {
  const { data } = await httpClient.post<AuthResponseDto>(
    `/api/v1/auth/demo-login/${encodeURIComponent(username)}`,
  );
  return data;
}

export async function loginWithPassword(payload: LoginCommand): Promise<AuthResponseDto> {
  const { data } = await httpClient.post<AuthResponseDto>('/api/v1/auth/login', payload);
  return data;
}

export async function getMe(): Promise<UserProfileDto> {
  const { data } = await httpClient.get<UserProfileDto>('/api/v1/auth/me');
  return data;
}
