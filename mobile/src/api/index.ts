import { createHttpApi } from './http';
import { createMockApi } from './mock';
import type { Api } from './types';

export * from './types';

let token: string | null = null;
export const setToken = (t: string | null) => { token = t; };
const getToken = () => token;

/**
 * EXPO_PUBLIC_API_URL berilsa (masalan http://192.168.1.10:8080) — Go backendga ulanadi.
 * Berilmasa — xotiradagi mock ma'lumotlar ishlatiladi.
 */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').trim();
export const USING_MOCK = !API_URL;

export const api: Api = USING_MOCK ? createMockApi(getToken) : createHttpApi(API_URL, getToken);
