
function LoadingState() {
  return (
    <div className="mt-8 flex flex-col gap-4" aria-label="Loading content">
      {[1, 2, 3, 4].map((item) => (
        <div
          key={item}
          className="
            h-20 w-[100%] animate-pulse
            rounded-2xl bg-plumb-surface/70
            dark:bg-plumb-dark-surface
          "
        />
      ))}
    </div>
  );
}

export default LoadingState;