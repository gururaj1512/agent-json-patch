'use strict';

// MODULES //

var tape = require( 'tape' );
var main = require( 'agent-json-patch' );


// TESTS //

tape( 'require: the package exports only its public functions', function test( t ) {
	t.deepEqual( Object.keys( main ).sort(), [ 'createView' ], 'exports expected names' );
	t.end();
});

tape( 'require: the package creates a view', function test( t ) {
	var options;
	var state;

	state = {
		'title': 'Chart',
		'owner': 'Ana'
	};
	options = {
		'read': [ '/title' ]
	};
	t.deepEqual( main.createView( state, options ), {
		'title': 'Chart'
	}, 'returns expected value' );
	t.end();
});
