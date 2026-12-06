export function AuraLogo({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="22" stroke="#A18BFF" strokeWidth="2.5" fill="#12112A" />
      <circle cx="24" cy="24" r="14" stroke="#6555D9" strokeWidth="2.5" />
      <path
        d="M24 11L32.5 32H28.3L26.5 27.3H21.5L19.7 32H15.5L24 11ZM22.6 24.2H25.4L24 20.1L22.6 24.2Z"
        fill="#F7F6FC"
      />
    </svg>
  );
}
