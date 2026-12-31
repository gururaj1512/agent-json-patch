import { apply } from 'atomic-json-patch';
import type { Patch } from 'atomic-json-patch';

interface Chart {
    title: string;
}

const chart: Chart = {
    'title': 'Chart'
};
const patch: Patch = [
    {
        'op': 'replace',
        'path': '/title',
        'value': 'Sales chart'
    }
];
const result = apply( chart, patch );

if ( result.ok ) {
    const newChart = result.document as Chart;
}
