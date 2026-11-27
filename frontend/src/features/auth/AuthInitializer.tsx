import { useEffect, useRef, type ReactNode } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import {
  clearSession,
  setAccessToken,
  setCredentials,
  setInitializing,
} from "@/features/auth/authSlice";
import {
  useLazyCheckAuthQuery,
  useLazyRefreshTokenQuery,
} from "@/services/endpoints/devHubApi";

export function AuthInitializer({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const status = useAppSelector((state) => state.auth.status);
  const [triggerRefresh] = useLazyRefreshTokenQuery();
  const [triggerCheckAuth] = useLazyCheckAuthQuery();
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current || status !== "idle") return;
    startedRef.current = true;

    const bootstrapSession = async () => {
      dispatch(setInitializing());
      try {
        const refreshed = await triggerRefresh().unwrap();
        if (!refreshed?.accessToken) {
          dispatch(clearSession());
          return;
        }
        dispatch(setAccessToken(refreshed.accessToken));

        const checkResult = await triggerCheckAuth().unwrap();
        if (checkResult?.authenticated && checkResult.user) {
          dispatch(
            setCredentials({
              accessToken: refreshed.accessToken,
              user: checkResult.user,
            }),
          );
        } else {
          dispatch(clearSession());
        }
      } catch {
        dispatch(clearSession());
      }
    };

    void bootstrapSession();
  }, [dispatch, status, triggerCheckAuth, triggerRefresh]);

  return <>{children}</>;
}
