import * as React from "react";

interface Step {
  label: string;
  status: "pending" | "current" | "completed";
}

const steps: Step[] = [
  { label: "Apertura", status: "completed" },
  { label: "Recepción de pedidos", status: "current" },
  { label: "Entrega", status: "pending" },
  { label: "Mermas", status: "pending" },
  { label: "Corte de caja", status: "pending" },
];

export function CycleStepper() {
  return (
    <div className="w-full">
      <div className="flex items-center gap-1">
        {steps.map((step, index) => (
          <div key={step.label} className="flex flex-col items-center gap-2">
            {/* Step line */}
            {index < steps.length - 1 && (
              <div className="w-full h-1 bg-border relative">
                <div className={`h-1 w-full ${step.status === "completed" ? "bg-primary" : "bg-transparent"}`} />
              </div>
            )}
            {/* Step circle */}
            <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
              step.status === "completed"
                ? "bg-primary text-primary-foreground"
                : step.status === "current"
                  ? "bg-clay text-white"
                  : "bg-surface border border-border text-muted"
            }`}>
              {step.status === "completed" ? (
                <span className="text-xs font-bold">✓</span>
              ) : (
                <span className="text-xs font-medium">{index + 1}</span>
              )}
            </div>
            {/* Step label */}
            <span className={cn(
              "text-xs font-medium",
              step.status === "completed" || step.status === "current"
                ? "text-primary"
                : "text-muted"
            )}>
              {step.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}