async function unify_helper (args, pattern, template, value) {
  const matches = (t, v) => {
    if (typeof t == 'string' || typeof v == 'string') {
      return t == v
    }
    
    if (!t || !v) {
      return null
    }   
    
    if (t.query) {
      return true
    }
    
    if (t.concept) {
      if (v.unknown && !t.value) {
        return true;
      }
      return args.isA(v.value, t.value)
    }   

    /* wtf
    if (!t.value && !v.value) {
      return this.isA(v.value, t.value);
    } 
    */
    
    return t.value && v.value && t.value == v.value
  }
  
  for (const arg of pattern) {
    const u = await args.unify(template[arg], value[arg])
    if (u?.marker == 'undefined') { 
      return false
    }   
    if (u !== undefined) {
      if (u) {
        continue
      } else {
        return false
      }
    }
    if (!matches(template[arg], value[arg])) {
      return null
    }
  }
  return value
}

module.exports = {
  unify_helper,
}
