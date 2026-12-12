import { checkPassword, createRoleSession, destroyRoleSession, hasRoleSession } from "./token";

const ADMIN_COOKIE = "pa_admin_session";
const VIEWER_COOKIE = "pa_viewer_session";
const TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7일

export const createAdminSession = () => createRoleSession(ADMIN_COOKIE, "admin", TTL_MS);
export const destroyAdminSession = () => destroyRoleSession(ADMIN_COOKIE);
export const isAdminAuthenticated = () => hasRoleSession(ADMIN_COOKIE, "admin");
export const checkAdminPassword = (candidate: string) =>
  checkPassword(candidate, process.env.ADMIN_PASSWORD, "ADMIN_PASSWORD");

/** 공개 범위 "비밀번호" 글을 여는 공용 비밀번호. (DEV-SPEC 1장, 9장) */
export const createViewerSession = () => createRoleSession(VIEWER_COOKIE, "viewer", TTL_MS);
export const isViewerAuthenticated = () => hasRoleSession(VIEWER_COOKIE, "viewer");
export const checkViewerPassword = (candidate: string) =>
  checkPassword(candidate, process.env.VIEWER_PASSWORD, "VIEWER_PASSWORD");
