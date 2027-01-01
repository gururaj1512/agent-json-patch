import { formatErrors, safeApply } from 'agent-json-patch';
import type { Options, Problem } from 'agent-json-patch';

interface Chart {
    title: string;
}

function validate( next: Chart ): Array<Problem> {
    if ( typeof next.title === 'string' ) {
        return [];
    }
    return [
        {
            'path': '/title',
            'message': 'must be text'
        }
    ];
}

const chart: Chart = {
    'title': 'Chart'
};
const options: Options = {
    'read': [ '/title' ],
    'write': [ '/title' ],
    'validate': validate
};

// The text which the model returned:
const reply = '[ { "op": "replace", "path": "/title", "value": "Sales chart" } ]';

const result = safeApply( chart, JSON.parse( reply ), options );

if ( result.ok ) {
    const newChart = result.state as Chart;
} else {
    const feedback = formatErrors( result.errors );
}
