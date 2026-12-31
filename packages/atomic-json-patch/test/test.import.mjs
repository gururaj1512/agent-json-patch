// MODULES //

import tape from 'tape';
import { apply, formatPointer, getValue, parsePointer } from 'atomic-json-patch';


// TESTS //

tape( 'import: the package can be imported by name', function test( t ) {
	const patch = [
		{
			'op': 'remove',
			'path': '/0'
		}
	];
	t.deepEqual( apply( [ 'a', 'b' ], patch ).document, [ 'b' ], 'returns expected document' );
	t.strictEqual( getValue( [ 'a', 'b' ], '/1' ), 'b', 'returns expected value' );
	t.deepEqual( parsePointer( '/a~1b/0' ), [ 'a/b', '0' ], 'returns expected value' );
	t.strictEqual( formatPointer( [ 'a/b', '0' ] ), '/a~1b/0', 'returns expected value' );
	t.end();
});
