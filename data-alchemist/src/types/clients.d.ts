export interface Client {
  ClientID: string;
  ClientName: string;
  PriorityLevel: number;
  RequestedTaskIDs: string; 
  GroupTag: string;
  AttributesJSON: string;
}
