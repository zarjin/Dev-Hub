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
  useLazyGetCurrentUserQuery,
  useLazyRefreshTokenQuery,
} from "@/services/endpoints/devHubApi";

export function AuthInitializer({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const status = useAppSelector((state) => state.auth.status);
  const [triggerRefresh] = useLazyRefreshTokenQuery();
  const [triggerGetMe] = useLazyGetCurrentUserQuery();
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

        try {
          const me = await triggerGetMe().unwrap();
          dispatch(
            setCredentials({
              accessToken: refreshed.accessToken,
              user: me,
            }),
          );
          return;
        } catch {
          const checkResult = await triggerCheckAuth().unwrap();
          if (checkResult?.authenticated && checkResult.user) {
            dispatch(
              setCredentials({
                accessToken: refreshed.accessToken,
                user: checkResult.user,
              }),
            );
            return;
          }
        }

        dispatch(clearSession());
      } catch {
        dispatch(clearSession());
      }
    };

    void bootstrapSession();
  }, [dispatch, status, triggerCheckAuth, triggerGetMe, triggerRefresh]);

  return <>{children}</>;
}
