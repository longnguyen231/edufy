import { useSearchParams, useRouter } from "next/navigation";
const useSearchParam = <T extends string>({
  key,
  defaultValue,
}: {
  key: string;
  defaultValue?: T;
}): [T, (value: T) => void] => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const setter = (value: T) => {
    const newParams = new URLSearchParams(searchParams.toString());
    newParams.set(key, value as string);
    router.replace(`?${newParams.toString()}`);
  };
  return [(searchParams.get(key) || defaultValue || "") as T, setter];
};
export default useSearchParam;
