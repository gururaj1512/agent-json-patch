// MODULES //

import tape from 'tape';
import { createView, formatErrors, safeApply } from 'agent-json-patch';


// TESTS //

tape( 'import: the package can be imported by name', function test( t ) {
	const options = {
		'read': [ '/1' ]
	};
	t.deepEqual( createView( [ 'a', 'b' ], options ), [ null, 'b' ], 'creates a view' );
	t.deepEqual( safeApply( 'a', [], options ).state, 'a', 'applies a patch' );
	t.strictEqual( formatErrors( [] ), '', 'formats errors' );
	t.end();
});
