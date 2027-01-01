// MODULES //

import tape from 'tape';
import { createView } from 'agent-json-patch';


// TESTS //

tape( 'import: the package can be imported by name', function test( t ) {
	const options = {
		'read': [ '/1' ]
	};
	t.deepEqual( createView( [ 'a', 'b' ], options ), [ null, 'b' ], 'returns expected value' );
	t.end();
});
