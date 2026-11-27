import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FolderKanban } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { EmptyState } from "@/components/feedback/EmptyState";
import {
  TaskPriorityBadge,
  TaskStatusBadge,
} from "@/components/shared/StatusBadge";
import workspaceReducer, {
  markAlertRead,
  setTheme,
} from "@/features/workspace/workspaceSlice";

describe("UI components and workspace preferences", () => {
  it("renders task badges and empty state cleanly", () => {
    render(
      <div>
        <TaskStatusBadge status="IN_PROGRESS" />
        <TaskPriorityBadge priority="URGENT" />
        <EmptyState
          icon={FolderKanban}
          title="No tasks yet"
          description="Create your first task."
        />
      </div>,
    );

    expect(screen.getByText("In Progress")).toBeInTheDocument();
    expect(screen.getByText("Urgent")).toBeInTheDocument();
    expect(screen.getByText("No tasks yet")).toBeInTheDocument();
  });

  it("invokes confirm handler from ConfirmDialog", async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();

    render(
      <ConfirmDialog
        open
        onOpenChange={() => undefined}
        title="Delete Task"
        description="Confirm deletion"
        confirmLabel="Delete Now"
        onConfirm={onConfirm}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Delete Now" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("persists workspace theme and alert read state", () => {
    let state = workspaceReducer(undefined, setTheme("dark"));
    expect(state.theme).toBe("dark");

    state = workspaceReducer(
      state,
      markAlertRead({ userId: "usr_1", alertId: "inv:1" }),
    );
    expect(state.readAlertIdsByUser["usr_1"]).toEqual(["inv:1"]);
  });
});
