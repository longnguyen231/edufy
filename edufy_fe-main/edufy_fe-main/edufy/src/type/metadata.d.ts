export interface Metadata {
	code: number;
	requestId: string;
	timestamp: string;
	page?: number | null;
	size?: number | null;
	total?: number | null;
	totalPages?: number | null;
	totalElements?: number | null;
}
