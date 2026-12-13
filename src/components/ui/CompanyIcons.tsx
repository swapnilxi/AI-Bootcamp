import React from "react";

interface IconProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
  colored?: boolean;
}

/**
 * Microsoft flat vector icon (derived from public/microsoft-150-svgrepo-com.svg).
 * Responsive to both dark and light mode via currentColor and theme-aware styling.
 */
export function MicrosoftIcon({
  className = "w-3.5 h-3.5",
  colored = false,
  ...props
}: IconProps) {
  if (colored) {
    return (
      <svg
        viewBox="0 0 20 20"
        className={className}
        aria-hidden="true"
        {...props}
      >
        <rect x="0" y="0" width="9" height="9" fill="#F25022" />
        <rect x="10" y="0" width="10" height="9" fill="#7FBA00" />
        <rect x="0" y="11" width="9" height="9" fill="#00A4EF" />
        <rect x="10" y="11" width="10" height="9" fill="#FFB900" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 20 20"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M10,20 L20,20 L20,11 L10,11 L10,20 Z M0,20 L9,20 L9,11 L0,11 L0,20 Z M10,10 L20,10 L20,0 L10,0 L10,10 Z M0,10 L9,10 L9,0 L0,0 L0,10 Z" />
    </svg>
  );
}

/**
 * Apple flat vector icon (derived from public/apple-logo-svgrepo-com.svg).
 * Fully responsive to both dark and light modes via currentColor:
 * In light mode: clean dark silhouette (#0C0B0A / dark accent).
 * In dark mode: luminous light silhouette (#FAF6F0 / light accent).
 */
export function AppleIcon({ className = "w-3.5 h-3.5", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 22.773 22.773"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M15.769,0c0.053,0,0.106,0,0.162,0c0.13,1.606-0.483,2.806-1.228,3.675c-0.731,0.863-1.732,1.7-3.351,1.573 c-0.108-1.583,0.506-2.694,1.25-3.561C13.292,0.879,14.557,0.16,15.769,0z" />
      <path d="M20.67,16.716c0,0.016,0,0.03,0,0.045c-0.455,1.378-1.104,2.559-1.896,3.655c-0.723,0.995-1.609,2.334-3.191,2.334 c-1.367,0-2.275-0.879-3.676-0.903c-1.482-0.024-2.297,0.735-3.652,0.926c-0.155,0-0.31,0-0.462,0 c-0.995-0.144-1.798-0.932-2.383-1.642c-1.725-2.098-3.058-4.808-3.306-8.276c0-0.34,0-0.679,0-1.019 c0.105-2.482,1.311-4.5,2.914-5.478c0.846-0.52,2.009-0.963,3.304-0.765c0.555,0.086,1.122,0.276,1.619,0.464 c0.471,0.181,1.06,0.502,1.618,0.485c0.378-0.011,0.754-0.208,1.135-0.347c1.116-0.403,2.21-0.865,3.652-0.648 c1.733,0.262,2.963,1.032,3.723,2.22c-1.466,0.933-2.625,2.339-2.427,4.74C17.818,14.688,19.086,15.964,20.67,16.716z" />
    </svg>
  );
}
