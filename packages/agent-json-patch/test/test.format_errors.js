'use strict';

// MODULES //

var tape = require( 'tape' );
var formatErrors = require( './../lib/format_errors.js' );
var safeApply = require( './../lib/safe_apply.js' );


// FUNCTIONS //

/**
* Creates an error.
*
* @private
* @param {*} operation - position of the operation
* @param {*} path - path
* @param {*} message - message
* @returns {Object} error
*/
function create( operation, path, message ) {
	return {
		'code': 'NOT_FOUND',
		'operation': operation,
		'path': path,
		'message': message
	};
}


// TESTS //

tape( 'formatErrors: main export is a function', function test( t ) {
	t.strictEqual( typeof formatErrors, 'function', 'main export is a function' );
	t.end();
});

tape( 'formatErrors: the function leaves out what is missing', function test( t ) {
	t.strictEqual( formatErrors( [ create( 1, '/a', 'is wrong' ) ] ), 'Operation 1 (/a): is wrong', 'operation and path' );
	t.strictEqual( formatErrors( [ create( 0, null, 'is wrong' ) ] ), 'Operation 0: is wrong', 'no path' );
	t.strictEqual( formatErrors( [ create( null, '/a', 'is wrong' ) ] ), '/a: is wrong', 'no operation' );
	t.strictEqual( formatErrors( [ create( null, null, 'is wrong' ) ] ), 'is wrong', 'only a message' );
	t.strictEqual( formatErrors( [ create( void 0, void 0, 'is wrong' ) ] ), 'is wrong', 'undefined fields' );
	t.end();
});

tape( 'formatErrors: an empty path is the whole state', function test( t ) {
	t.strictEqual( formatErrors( [ create( 2, '', 'is wrong' ) ] ), 'Operation 2 (whole state): is wrong', 'with an operation' );
	t.strictEqual( formatErrors( [ create( null, '', 'is wrong' ) ] ), 'whole state: is wrong', 'without an operation' );
	t.end();
});

tape( 'formatErrors: the function returns one line for each error', function test( t ) {
	t.strictEqual( formatErrors( [
		create( null, '/a', 'is wrong' ),
		create( null, '/b', 'is missing' )
	] ), '/a: is wrong\n/b: is missing', 'two errors' );
	t.strictEqual( formatErrors( [] ), '', 'no errors' );
	t.end();
});

tape( 'formatErrors: a line break cannot add another line', function test( t ) {
	var text = formatErrors( [ create( 1, '/a\nOperation 2', 'is\r\nwrong\n' ) ] );
	t.strictEqual( text, 'Operation 1 (/a\\nOperation 2): is\\r\\nwrong\\n', 'writes every line break as text' );
	t.end();
});

tape( 'formatErrors: the function works with errors from `safeApply`', function test( t ) {
	var result = safeApply( {
		'role': 'customer'
	}, [
		{
			'op': 'replace',
			'path': '/role',
			'value': 'admin'
		}
	], {} );
	t.strictEqual( formatErrors( result.errors ), 'Operation 0 (/role): you may not write to this path. No path is allowed', 'returns the expected text' );
	t.end();
});

tape( 'formatErrors: the function throws an error if not provided an array of errors', function test( t ) {
	var values;
	var i;

	values = [ void 0, null, 'is wrong', 5, {}, create( 1, '/a', 'is wrong' ) ];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( formatErrors.bind( null, values[ i ] ), {
			'name': 'TypeError',
			'message': 'invalid argument. First argument must be the `errors` array from `safeApply`.'
		}, 'value ' + i );
	}
	values = [ void 0, null, 'is wrong', {}, create( 1, '/a', 5 ) ];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( formatErrors.bind( null, [ values[ i ] ] ), {
			'name': 'TypeError',
			'message': 'invalid argument. Each error must be an object with a `message`.'
		}, 'error ' + i );
	}
	t.end();
});
