interface Window {
  zano?: {
    request: (method: string, params?: any) => Promise<any>;
  };
}
