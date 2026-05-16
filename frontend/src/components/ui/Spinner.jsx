export default function Spinner({ size = "md", className = "" }) {
  const sizes = { sm: "h-4 w-4 border-2", md: "h-8 w-8 border-2", lg: "h-12 w-12 border-3" };
  return <div className={`spinner-primary ${sizes[size] || sizes.md} ${className}`} />;
}

export function PageSpinner() {
  return (
    <div className="flex h-full min-h-[300px] items-center justify-center">
      <Spinner size="lg" />
    </div>
  );
}
