import { Toaster as Sonner } from 'sonner';

export function Toaster() {
  return (
    <Sonner
      position="top-right"
      richColors
      closeButton
      toastOptions={{
        style: {
          background: 'white',
        },
        className: 'border border-gray-200 shadow-lg',
      }}
    />
  );
}
