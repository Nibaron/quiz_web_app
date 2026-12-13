import { Input } from 'antd';
import { SearchIcon } from '../../assets/icons';

// Search box (Ant Design Input) with a clear button
export default function SearchInput({ value, onChange, placeholder = 'Search...', label = 'Search' }) {
    return (
        <Input
            type="search"
            value={value}
            onChange={e => onChange(e.target.value)}
            placeholder={placeholder}
            aria-label={label}
            allowClear
            prefix={<SearchIcon className="text-muted" />}
            className="w-full sm:!w-60"
        />
    );
}
