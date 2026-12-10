export type Course = {
  id: string;
  code: string;
  name: string;
  color: string;
};

export type ClassSession = {
  id: string;
  code: string;
  name: string;
  faculty: string;
  location: string;
  /** 24-hour "HH:mm" */
  start: string;
  /** 24-hour "HH:mm" */
  end: string;
};
